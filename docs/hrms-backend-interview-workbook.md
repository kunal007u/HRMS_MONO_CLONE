# HRMS backend interview and project practice workbook

Bro, the goal is to explain what happens when someone clicks Sign In, why each piece exists, and how you would design it yourself. Start with the small example, open the real file, predict what happens, then test your prediction. You do not need to memorize Sequelize signatures or advanced TypeScript to understand the system.

Study in this order: **login → RBAC → pages**. RBAC stands for **role based access control**. The backend decides identity and access; the frontend uses those decisions to display the application.

This workbook follows the repository as of November 27, 2026. The earlier [Phase 1 notes](phase-01-login-learning-notes.md) remain a historical introduction. This workbook includes the token middleware, permission tree, sidebar, and route paths added since then.

## Study map

1. [How to practice](#how-to-practice)
2. [Project map and design questions](#project-map-and-design-questions)
3. [Part 1 Login](#part-1-login)
4. [Part 2 RBAC](#part-2-rbac)
5. [Part 3 Pages and navigation](#part-3-pages-and-navigation)
6. [Practice lab](#practice-lab)
7. [Production review of this project](#production-review-of-this-project)
8. [Interview questions and model answers](#interview-questions-and-model-answers)
9. [System design DSA OOP and Agile](#system-design-dsa-oop-and-agile)
10. [Checkpoint answer key](#checkpoint-answer-key)
11. [Small concepts glossary](#small-concepts-glossary)
12. [Revision plan](#revision-plan)

## How to practice

Use a 25 to 40 minute session for one or two lessons, not the entire workbook. Each lesson gives you a file, a simple explanation, a checkpoint, and the reasoning an interviewer is looking for.

For every checkpoint:

1. Open the linked file in your IDE.
2. Point to the exact expression that answers the question.
3. Explain it aloud without reading the explanation.
4. Predict one success case and one failure case.
5. Write your answer before checking the answer key.

Use this answer pattern in interviews:

> The requirement is ___. I put the rule in ___ because ___. The input is ___ and the result is ___. I handle ___ when it fails. I would test ___. The current limitation is ___.

Small, correct sentences beat a paragraph of buzzwords. If you forget a method name, explain the database operation first and look up the syntax afterward.

Code-reading exercises do not require database changes. Do experiments that alter users, roles, permissions, or sessions only in a disposable development/test database. A login itself changes the employee's current session ID in this implementation.

### What exists now

| Area | Current implementation |
|---|---|
| Login | Employee lookup, bcrypt comparison, role lookup, JWT signing, session ID storage |
| Protected permission endpoint | JWT verification, active employee/session check, role permission query |
| Navigation data | Recursive route tree with backend paths and sibling priorities |
| Database setup | Migrations, test employee, initial role, routes, permissions, alignment seeders |
| Frontend | Login and permission mutations, Redux, persisted state, nested layouts, recursive sidebar |
| Page routing | Three private pages registered: Admin Dashboard, All Employees, Personal Details |
| Full business authorization | Not established merely by the menu endpoint; each business API still needs checks |
| Logout and renewal | No logout or refresh endpoint in the current auth router |
| Automated backend tests | The package's `test` script is still a placeholder |

The alignment manifest defines 40 menu entries. A file containing 40 definitions does not prove that the database currently contains or grants all 40; verify execution and query results separately.

## Project map and design questions

### Think of a school office

The browser is a visitor. Express is the office reception. Login checks who the visitor is. A role describes their job. A permission says which task they may do. PostgreSQL stores the records. A sidebar is the sign showing available rooms; hiding a sign does not lock the room.

Real engineering translation: **presentation, authentication, authorization, and persistence are separate responsibilities**.

### Keep three meanings of route separate

| Meaning | Example | What it does |
|---|---|---|
| Express API route | `POST /auth/employeeLogin` | Chooses a backend handler |
| Database route record | `Admin Dashboard`, a UUID, and a path | Describes a permission target and menu item |
| React route | `/admin/dashboard/admin-dashboard` | Chooses a frontend page |

A row in the routes table creates neither an API handler nor a React component.

### File reading map

| Read order | File | Question to answer |
|---|---|---|
| 1 | [Backend server](../hrms-backend/server.ts) | What runs when the backend starts? |
| 2 | [Database connection](../hrms-backend/config/database.ts) | How does application code reach PostgreSQL? |
| 3 | [Route mounting](../hrms-backend/src/routes/index.ts) | Where does `/auth` come from? |
| 4 | [Auth router](../hrms-backend/src/routes/authRoute.ts) | Which requests require token verification? |
| 5 | [Login controller](../hrms-backend/src/controllers/EmployeeController/employeeLogin.ts) | What must succeed before a token is returned? |
| 6 | [Employee model](../hrms-backend/src/model/employee.model.ts) | What fields and password behavior exist? |
| 7 | [Role model](../hrms-backend/src/model/roles.model.ts) | What does a role look like? |
| 8 | [Token middleware](../hrms-backend/src/middlewares/auth.ts) | What makes a protected request acceptable? |
| 9 | [Permission model](../hrms-backend/src/model/permission.model.ts) | How are roles and routes connected? |
| 10 | [Route model](../hrms-backend/src/model/route.model.ts) | How is menu hierarchy represented? |
| 11 | [Permission controller](../hrms-backend/src/controllers/AdminController/readPermission.ts) | How are readable routes queried and nested? |
| 12 | [Frontend login](../hrms-frontend/src/pages/Accounts/Login.tsx) | How do the two API requests connect? |
| 13 | [Frontend router](../hrms-frontend/src/Routes/AppRouting.tsx) | Where does the destination render? |

### Design before syntax

Before building a feature yourself, ask:

1. Who is the actor, and what are they trying to do?
2. What data already exists, and what must be created?
3. Who owns the truth: browser, backend, or database?
4. Which values arrive from an untrusted caller?
5. What must be validated before work happens?
6. What relationships and constraints preserve valid data?
7. What response and failure behavior does the client need?
8. What changes if requests arrive together or dependencies fail?
9. How will I prove the behavior with tests?

For login, these questions lead to an existing employee record, a password-verification step, session policy, a signed token, and consistent error handling. They do not start with choosing a folder name.

## Part 1 Login

### L1 Start the server and connect to the database

**Open:** [server.ts](../hrms-backend/server.ts) and [database.ts](../hrms-backend/config/database.ts).

`express()` creates the server application. `app.listen()` begins accepting connections on a port. Port 9000 identifies this backend service on your development machine; it is not an employee identifier or database port.

`new Sequelize(DATABASE_URL, ...)` configures an ORM connection to PostgreSQL. ORM means object relational mapper: your JavaScript operations are translated into database queries. `pg` is the PostgreSQL driver used underneath Sequelize. You still need SQL knowledge to understand constraints, joins, indexes, and performance.

`authenticate()` tests connectivity. It does not create tables or insert users. That distinction explains why your first successful startup still had an empty database.

`dotenv.config()` loads environment values into `process.env`. A database URL contains connection settings; a JWT secret signs tokens. They are different secrets. The application and CLI both read `DATABASE_URL` so migrations and runtime queries target the same database.

**Current behavior:** database authentication happens inside the listen callback, after listening begins. **Production thinking:** validate configuration and essential dependencies before declaring readiness; distinguish a live process from one ready to serve database-backed requests.

**Checkpoint L1:** If PostgreSQL is offline but Express starts listening, does a successful TCP connection to port 9000 prove login works? Explain.

**Interview sentence:** “I distinguish server liveness, application readiness, and database connectivity.”

### L2 Understand the HTTP request

**Open:** [account-service.ts](../hrms-frontend/src/Services/account-service.ts), [authRoute.ts](../hrms-backend/src/routes/authRoute.ts), and [index.ts](../hrms-backend/src/routes/index.ts).

The frontend asks the backend to perform login:

```http
POST /auth/employeeLogin
Content-Type: application/json

{"email":"john.doe@example.com","password":"example-input"}
```

- Method: the kind of operation; login uses POST rather than placing a password in a URL.
- Path: selects the API handler.
- Headers: metadata, including the body's format and later the access token.
- Body: submitted credentials.
- Response: status, headers, and an optional body sent back.

The auth router declares `/employeeLogin`; its parent mounts it under `/auth`. Combine the mount path and child path to get the full endpoint. Your frontend interceptor prepends `VITE_BASE_URL`; if that variable already includes an extra prefix, the resulting URL must still match the server.

POST does not encrypt credentials. HTTPS protects data in transit. In production, credentials and session-bearing requests must use TLS. [OWASP authentication guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)

**Checkpoint L2:** Where should a password go: URL path, query string, or JSON body? What additional protection is needed beyond choosing the body?

### L3 Follow the Express request pipeline

**Open:** [server.ts](../hrms-backend/server.ts).

```text
Incoming request
    → CORS middleware
    → JSON parser
    → mounted router
    → matching controller
    → response
```

`express.json()` reads a matching JSON request body and makes it available as `req.body`. A controller is just the function responsible for handling a matched request; it is not a special Express class.

CORS controls how browsers permit cross-origin interactions. Frontend port 5173 and backend port 9000 are different origins. CORS is not identity verification: a non-browser client can send requests regardless of your browser-origin policy. A JSON request or custom token header can cause the browser to send an OPTIONS preflight first.

For a protected endpoint, middleware comes before the controller:

```ts
router.get("/readPermission", [verifyToken], readPermission);
```

`next()` continues the pipeline. Sending a failure response should end that path; calling `next()` afterward can run protected work despite the failure.

**Checkpoint L3:** Why does login have no `verifyToken` in front of it, while reading permissions does?

### L4 Read validation before database work

**Open:** the start of `employeeLogin` in [employeeLogin.ts](../hrms-backend/src/controllers/EmployeeController/employeeLogin.ts).

```ts
const { email, password } = req.body;
if (!email || !password) { /* respond */ }
```

Destructuring extracts properties. The current condition rejects falsy values, including empty strings. It does not establish that the values are strings, that the email is in an acceptable format, or that the body is an object. A truthy number can reach `email.toLowerCase()` and fail unexpectedly.

Your thinking should be: “Before using a value as a string, prove it is a string.” Frontend validation helps people fill the form; backend validation protects the endpoint against every caller.

Normalize email consistently when creating and finding users. Lowercasing only during login is not a complete case-insensitive email policy. Do not silently trim, lowercase, or otherwise transform passwords.

**Checkpoint L4:** What happens to the current controller if someone submits `email: 123` with a nonempty password? What response would be more appropriate?

### L5 Find one employee and understand SQL

**Open:** `getUserByEmail` in [employeeLogin.ts](../hrms-backend/src/controllers/EmployeeController/employeeLogin.ts).

```ts
Employees.findOne({
    where: {
        email: email.toLowerCase(),
        isActive: true,
    },
});
```

Both conditions must match the same row: email matches AND account is active. It is not “try email, then try isActive.” `findOne()` resolves to an instance or `null`. `findAll()` resolves to an array, possibly empty.

Conceptually the query resembles:

```sql
SELECT *
FROM employees
WHERE email = :email AND "isActive" = true
LIMIT 1;
```

`:email` represents a bound input, not string concatenation. Normal ORM conditions help parameterize values; raw SQL must also bind its inputs. Do not assume an ORM makes every possible query safe.

The password hash is needed for verification, but it must not be included in the public login response. Later, select only needed attributes rather than unnecessarily fetching personal identifiers and addresses.

**Checkpoint L5:** If the email exists but `isActive` is false, will this query return the employee? Point to the condition deciding it.

### L6 Understand password hashing

**Open:** the password setter in [employee.model.ts](../hrms-backend/src/model/employee.model.ts), the [test employee seeder](../hrms-backend/src/seeders/20261103203916-test-employee.cjs), and the login comparison.

Simple picture: the database stores a password fingerprint. Login asks a specialist function whether the submitted password matches that fingerprint. It does not recover the original password.

```js
const hash = await bcrypt.hash(password, 12);
const matches = await bcrypt.compare(submittedPassword, hash);
```

These are learning examples. Your controller currently calls `compareSync`. Hashing is one-way; encryption is reversible with a key. Base64 encoding is neither password hashing nor secure encryption.

The salt means equal passwords can produce different stored hashes. The encoded hash carries the parameters needed for comparison. Cost 12 controls work; it does not mean “encrypt the password 12 times.” Use `compare`, rather than generating a fresh random-salt hash and comparing strings.

The model setter hashes a password during relevant model assignments. `queryInterface.bulkInsert()` bypasses that setter, so our seed explicitly hashes first. Hash exactly once. Model hooks and raw/query-interface operations have different behavior; check which path your code uses.

Bcrypt work is expensive. Its synchronous API blocks Node's event loop; asynchronous APIs are preferable in request handling. Bcrypt also has a 72-byte input limit; bytes are not necessarily characters. Define and validate an appropriate password policy when hardening the application. [bcrypt documentation](https://github.com/kelektiv/node.bcrypt.js)

**Checkpoint L6:** Why would passing a pre-hashed password through our model setter make later login fail? Explain without saying “because bcrypt is broken.”

### L7 Fetch the role before building the token

**Open:** `getRoleById`, the role check, and `generateToken` in [employeeLogin.ts](../hrms-backend/src/controllers/EmployeeController/employeeLogin.ts).

An employee row contains `roleId`, not all role details. The role query retrieves the referenced record. A valid foreign key says the row exists; it does not automatically populate the role's name in the employee object.

Remember the capital-letter distinction:

```text
Role            → model used to query roles
role            → fetched role record
role.name       → this record's name, such as SUPER ADMIN
```

Your controller now passes the fetched role object to `generateToken(userData, role)`. Token generation reads `role.name`. Using `Role.name` would read model metadata, not the employee's database role name.

The role model uses `paranoid: true`, so normal model queries exclude soft-deleted roles. Role `isActive` is not filtered during login. That matches your chosen rule: an inactive role cannot be newly assigned, but existing employees may keep using it. That assignment policy still needs enforcement when assignment APIs are built.

**Checkpoint L7:** Does the employee's `roleId` alone give you the role's name? What operation supplies the name?

### L8 Issue the JWT and understand sessions

**Open:** `generateToken` in [employeeLogin.ts](../hrms-backend/src/controllers/EmployeeController/employeeLogin.ts).

The function generates a session UUID, stores it on the employee, and signs a JWT containing:

| Claim | Meaning in this project |
|---|---|
| `id` / `employeeId` | Employee identity; currently duplicated |
| `roleId` | Role whose permissions will be read |
| `role` | Role name |
| `employee_code` | Business identifier |
| `name` | Display name |
| `sessionId` | Identifies the current accepted login session |
| `iat` / `exp` | Issue/expiration timestamps generated through signing options |

A signed JWT normally contains a header, payload, and signature. Its payload is readable. The signature allows the backend to detect modifications when verifying it. Anyone can decode text; they cannot forge a valid signature without the required signing capability.

`Number(TOKEN_MAXAGE)` converts an environment string to a number. For `jsonwebtoken`, numeric `expiresIn` means seconds; a missing or invalid value must be rejected through configuration validation. Verify with the configured secret and accepted algorithm/claim policy; do not trust an algorithm merely because an untrusted token requests it. [jsonwebtoken documentation](https://github.com/auth0/node-jsonwebtoken)

Your design has server-side state: the middleware later looks up the employee and compares session IDs. It is not a purely stateless authentication system.

```text
Login A → token contains session S1; employee stores S1
Login B → token contains session S2; employee now stores S2
Request with token A → signature can be valid, but S1 != S2 → reject
```

This is effectively one-current-session behavior when requests pass through that middleware. Supporting several devices would require a different policy, often separate session records.

**Production reasoning:** session storage currently happens before signing. If signing fails, the old session can be replaced without a successful new login. Concurrent logins also need an intentional policy; the last stored session wins. Do not broadly retry authentication writes without thinking through their side effects.

**Checkpoint L8:** Why can a token be unexpired and correctly signed but still fail this project's session check?

### L9 Understand the response and frontend handoff

**Open:** [responseFunction.ts](../hrms-backend/src/utils/responseFunction.ts), [Login.tsx](../hrms-frontend/src/pages/Accounts/Login.tsx), and [account-service.ts](../hrms-frontend/src/Services/account-service.ts).

Login returns a success object with nested `status`, plus `data.token` and `data.profilePicture`. `name` also appears at the top level. The frontend reads the token from the JSON body, decodes it, merges claims with `data`, and dispatches `adminLogin`.

Two `.data` properties have different owners:

```text
response.data          → Axios response body
response.data.data     → backend envelope's data field
response.data.data.token → token inside that field
```

The token is also set in a response header, but this login handler uses the body. Browser JavaScript needs exposed CORS response headers to read non-safelisted response headers; a body field does not have that particular issue.

Frontend decoding supports display/navigation. It does not replace server verification. TanStack Query tracks request lifecycle; Redux stores shared client data. Neither library creates authentication security automatically.

**Checkpoint L9:** If `status.code` is checked only for truthiness, is that the same as checking it equals 200? What should determine HTTP success and envelope validity?

### L10 Follow the next authenticated request

**Open:** [httpService.ts](../hrms-frontend/src/Services/httpService.ts) and [auth.ts](../hrms-backend/src/middlewares/auth.ts).

The frontend request interceptor reads Redux and attaches `x-access-token`. The backend expects a token in that header, or falls back to `authorization`.

```text
GET /auth/readPermission
    → Read token from header
    → Verify JWT signature and expiration
    → Find employee by decoded ID and isActive true
    → Compare stored sessionId with token sessionId
    → Require a roleId in the verified claims
    → Call next()
    → Run readPermission
```

`req.roleId = decoded.roleId` attaches information to this request object so the next controller can reuse it. It is not a database query or another frontend field. `req.loggerId` in this code is a custom property holding employee identity, not a logging-library ID.

Current header parsing does not remove a `Bearer ` prefix. Sending `Authorization: Bearer ...` is not equivalent to sending the raw token to this implementation. Learn the intended standard, then implement its parsing deliberately rather than guessing.

**Checkpoint L10:** Why should the permission controller use the verified role context instead of accepting a caller's arbitrary `roleId` query parameter?

### L11 Understand async errors

**Open:** the callback passed to `jwt.verify` in [auth.ts](../hrms-backend/src/middlewares/auth.ts).

`async` functions return promises. `await` waits within that function; it does not freeze the whole Node server while asynchronous I/O completes. A callback's execution is another boundary.

Your middleware passes an `async` callback to `jwt.verify`, then awaits an employee query inside that callback. A rejected query there is not automatically caught by the outer `try/catch`, because the callback promise is not returned/awaited by that outer flow.

Express 5 forwards rejections from promises returned by handlers. It cannot automatically capture every detached callback promise. A later refactor can use one consistent async flow and deliberate error forwarding. The permission controller itself is an async handler, so an unhandled rejection there reaches Express 5's error pipeline, but the app still needs a consistent JSON error handler. [Express error handling](https://expressjs.com/en/guide/error-handling/)

**Checkpoint L11:** If the employee query fails inside that callback, why is “there is a try/catch somewhere above it” not enough?

### L12 Replay login from memory

Close the controller and draw this sequence before reopening it:

```mermaid
sequenceDiagram
    participant Browser
    participant Express
    participant Employee as Employee query
    participant Role as Role query
    participant Database
    Browser->>Express: POST email and password
    Express->>Employee: Find active employee
    Employee->>Database: SELECT employee
    Database-->>Express: Employee and stored hash
    Note over Express: Verify password with bcrypt
    Express->>Role: Find assigned role
    Role->>Database: SELECT role
    Database-->>Express: Role record
    Express->>Database: UPDATE employee sessionId
    Note over Express: Sign JWT
    Express-->>Browser: Login response with token
    Browser->>Express: GET permissions with token header
    Note over Express: Verify token and current session
```

**Checkpoint L12:** Name three checks before token issuance and three checks on the later protected request. Then explain why login success is not the same as complete authorization.

### Login interview recap

> I receive credentials in a POST body, validate them, find an active employee, compare the submitted password with the stored bcrypt hash, and retrieve the employee's role. I generate a session ID, store it, and sign a JWT containing employee and role claims. Later requests verify the signature and expiry and compare the token's session ID against the employee record. I would harden input validation, async error handling, secrets, rate limiting, and session lifecycle before deployment.

## Part 2 RBAC

### R1 Begin with business rules and relationships

**Open:** [employee.model.ts](../hrms-backend/src/model/employee.model.ts), [roles.model.ts](../hrms-backend/src/model/roles.model.ts), and [permission.model.ts](../hrms-backend/src/model/permission.model.ts).

Ask these before choosing an association method:

- Can one role be assigned to many employees? Yes.
- Does one employee have one role or several? In this project, at most one assigned role.
- Can one role access many modules? Yes.
- Can one module be accessed by several roles? Yes.
- Does the link itself contain information? Yes: create/read/update/delete flags.

Those answers produce this design:

```mermaid
erDiagram
    ROLES o|--o{ EMPLOYEES : assigned_to
    ROLES ||--o{ PERMISSIONS : grants
    ROUTES ||--o{ PERMISSIONS : targets
    ROUTES o|--o{ ROUTES : parent_of
    ROLES {
        uuid id PK
        string name
        boolean isActive
    }
    EMPLOYEES {
        uuid id PK
        uuid roleId FK "nullable during setup"
        string email
        string password "hash"
        uuid sessionId
    }
    PERMISSIONS {
        uuid id PK
        uuid roleId FK
        uuid routeId FK
        boolean canCreate
        boolean canRead
        boolean canUpdate
        boolean canDelete
    }
    ROUTES {
        uuid id PK
        uuid parentRouteId FK
        string name
        string path "nullable for groups"
        int priority
    }
```

The employee-role diagram describes assigned employees; the current nullable `roleId` also permits an employee with no role. Business login currently rejects a missing role.

The permissions table is a junction table with meaningful attributes. It represents a conceptual many-to-many relationship between roles and routes. You can query the junction directly without registering every possible many-to-many association.

**Checkpoint R1:** John and Sarah share the EMPLOYEE role. Where does the foreign key go, and why not put one employee ID on the role row?

### R2 Keep models migrations and seeders separate

**Open:** [employee migration](../hrms-backend/src/migrations/20261103201527-create-employees.cjs), [employee model](../hrms-backend/src/model/employee.model.ts), and [test employee seed](../hrms-backend/src/seeders/20261103203916-test-employee.cjs).

| Piece | School analogy | Engineering meaning |
|---|---|---|
| Migration | Build shelves and label compartments | Apply a database schema change |
| Model | Instructions for using a shelf | Map records and application behavior |
| Seeder | Put the first supplies on shelves | Insert initial/reference/test data |
| Business API | Staff use and change supplies | Read/write records during normal use |

Creating a record is not creating a table. An employee-creation endpoint normally inserts a row into a table created previously by migrations. A table-setup API is technically possible through explicit schema operations, but that is a different responsibility.

CLI means command line interface. `.sequelizerc` locates migration/seeder folders and the CLI configuration. `sequelize-cli.cjs` tells the CLI which connection to use. `.cjs` identifies CommonJS syntax inside this ESM package; your application TypeScript continues using `import` and `export`.

Migration history is stored in `SequelizeMeta`. The CLI compares filenames against that history and runs pending files in order. Editing an applied migration does not make it pending again. Several related columns can be grouped in one new migration; a migration file is not required for each individual column.

Schema evolution example:

```text
create-employees
create-roles
add-role-id-to-employees
create-routes
add-priority-to-routes
create-permissions
add-path-to-routes
```

For an existing populated table, introduce a nullable field if necessary, backfill valid data, then enforce a required constraint if the business rule needs it. “Just make it NOT NULL” can fail against existing rows.

Seeder execution history is not recorded by default in the CLI. Some of your early seeders attempt a duplicate insert if rerun; the alignment seeders explicitly look for existing records. Do not treat every seed file as equally repeatable. [Sequelize migration reference](https://sequelize.org/docs/v6/other-topics/migrations/)

**Checkpoint R2:** Why did adding `roleId` require a new migration even though the employee table already existed? What else needed updating in application code?

### R3 Understand constraints without guessing

**Open:** [role ID migration](../hrms-backend/src/migrations/20261110195108-add-role-id-to-employees.cjs) and [permission migration](../hrms-backend/src/migrations/20261114202858-create-permissions.cjs).

A constraint is a database-enforced rule. It applies even if a request bypasses the frontend.

| Rule | What it enforces | What it does not enforce |
|---|---|---|
| UUID data type | Acceptable UUID representation | That an employee is authorized |
| NOT NULL | A value must be present | Nonempty text or active role status |
| Foreign key | A non-null reference matches an existing key | That the referenced row is active |
| UNIQUE email | No duplicate stored email values under that constraint | A complete case-normalization policy |
| UNIQUE roleId plus routeId | One permission row per pair | That any of its flags are true |

For nullable `roleId`:

```text
null                           → absence allowed
empty string                   → invalid UUID
well-formed UUID, missing role  → foreign-key violation
existing role UUID              → reference accepted
```

The composite unique constraint allows ADMIN + Attendance and HR + Attendance, but rejects a second ADMIN + Attendance row. To change ADMIN's access, update that existing row. `unique_role_route` is the constraint's name, useful for error diagnosis and later schema changes; it is not another column.

**Checkpoint R3:** Does `allowNull: true` permit a made-up non-null role UUID? Does it make the role's `isActive` irrelevant to application policy?

**Production reasoning:** frontend role filtering improves usability. Backend role validation handles stale forms and direct callers. The foreign key handles referential integrity. All three protect different things. [PostgreSQL constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)

### R4 Generate UUIDs and bootstrap the first account

**Open:** [default role seed](../hrms-backend/src/seeders/20261112171007-default-role.cjs), [employee seed](../hrms-backend/src/seeders/20261103203916-test-employee.cjs), and [role assignment seed](../hrms-backend/src/seeders/20261112171537-assign-test-employee-role.cjs).

You never need to invent UUIDs by hand. Generate a value and, when seed relationships depend on it, keep it fixed in the seed definition:

```bash
node -e "console.log(require('node:crypto').randomUUID())"
```

Normal inserts can use your model or database defaults. Your database `gen_random_uuid()` default also supports raw inserts; an application-side UUID default alone is not a database default.

The bootstrap sequence is roles table → employee table/link available → role row → employee row → role assignment. Actual migration history also reflects the order you learned these features. Foreign-key dependencies, not file aesthetics, determine which referenced records must exist first.

Your role assignment uses:

```js
bulkUpdate("employees", valuesToChange, {
    id: knownEmployeeId,
    email: knownEmployeeEmail,
});
```

The conditions are AND, not fallback alternatives. Zero rows matching may complete without throwing, so verify the updated row. The earlier `column "0" does not exist` error happened because an array was supplied where the update-values object belonged; array indexes became candidate column names.

**Checkpoint R4:** Why can a seeder report success while changing no employees? How would you verify without returning password hashes or tokens?

### R5 Understand associations and query direction

**Open:** the bottom of [permission.model.ts](../hrms-backend/src/model/permission.model.ts).

```ts
Permissions.belongsTo(Role, { foreignKey: "roleId" });
Permissions.belongsTo(Route, { foreignKey: "routeId" });
```

Each permission row points to one role and one route. These associations tell Sequelize how to fetch related records with `include`. They use existing columns; they do not mean “add two more IDs to the permission row.” In our migration-managed setup, schema changes are applied separately.

In the original project, `Route.belongsToMany(Role, { through: Permission })` expresses another query direction: fetch roles associated with a route through the junction. It does not replace `Permission.belongsTo(Route)`. Our current permission query starts from Permissions and includes Route, so that direct association is the one it needs.

Defining `Model.associate = (...) => ...` is a project convention, not a function Sequelize magically invokes. A bootstrap module must call it. Your clone currently registers associations directly when the permission model module loads. Avoid circular imports as association setup grows.

Database foreign keys enforce integrity; ORM associations describe related-record queries. Learn which layer you are talking about. [Sequelize associations](https://sequelize.org/docs/v6/core-concepts/assocs/)

**Checkpoint R5:** Would a foreign key alone make `include: Route` work if Sequelize had no registered association?

### R6 Read the permission query as a sentence

**Open:** [readPermission.ts](../hrms-backend/src/controllers/AdminController/readPermission.ts).

```ts
Permissions.findAll({
    where: { roleId: id, canRead: true },
    attributes: ["canRead"],
    include: [{
        model: Route,
        where: { isActive: true },
        attributes: { exclude: ["createdAt", "updatedAt"] },
    }],
});
```

Read it aloud:

> Find every permission for the verified role that allows reading. Join its associated route, require that route to be active, and return selected permission fields plus route details.

`id` here is `req.roleId`. It is not the current page's route ID. There is no `routeId` filter because this endpoint returns all readable navigation entries.

`attributes: ["canRead"]` applies to the permission model. The included route still contributes its own selected fields. The include-level `where` makes that join required by default: a permission with no matching active route is excluded.

Conceptual SQL:

```sql
SELECT p."canRead", r.id, r.name, r.path, r."parentRouteId", r.priority
FROM permissions AS p
JOIN routes AS r ON r.id = p."routeId"
WHERE p."roleId" = :verifiedRoleId
  AND p."canRead" = true
  AND r."isActive" = true;
```

The alias names in generated SQL may differ. The point is the join and filters, not memorizing Sequelize's exact SQL output.

**Checkpoint R6:** HR has three permission rows: readable active Attendance, unreadable Payroll, and readable inactive Holidays. Which can this query return?

### R7 Build the menu from flat rows

**Open:** the `buildTree` function in [readPermission.ts](../hrms-backend/src/controllers/AdminController/readPermission.ts).

Think of a family photo: the rows store parent IDs, not visual indentation.

| ID shorthand | Name | parentRouteId | path | priority |
|---|---|---|---|---|
| E | Employee | null | null | 3 |
| A | All Employees | E | `/admin/employee/all-employees` | 2 |
| P | Personal Details | E | `/admin/employee/personal-details` | 1 |
| H | Holidays | E | `/admin/employee/holidays` | 7 |

The current recursive function:

1. Filters routes whose `parentRouteId` equals the requested parent.
2. Sorts those siblings by priority.
3. Builds each output node.
4. Repeats using the node's own ID as the next parent ID.

An empty match produces `[]`, which is the stopping condition. Starting with `parentId = null` finds roots. Grandchildren use the same rule: each points to its immediate parent. The legacy `childRouteId` column remains, but this builder does not use it.

```text
buildTree(null)
    → Employee
        buildTree(E)
            → Personal Details
            → All Employees
            → Holidays
```

Sorting happens after `filter`, which created a new array. This avoids sorting the original query array in place at that step.

**Checkpoint R7:** If a readable child points to a parent excluded from the readable route list, will it appear when building from null? What policy should the product choose?

**Production reasoning:** reject cyclic parent chains when creating/editing routes and consider depth bounds. A foreign key checks existence, not that the hierarchy is acyclic. In a single-parent structure, a disconnected cycle may be silently omitted from a root traversal rather than always causing infinite recursion. Test both missing nodes and recursion safety; do not assume every malformed hierarchy has the same failure.

### R8 Separate menu data from actual authorization

The menu endpoint says what the client should display. It does not prove that an employee may read every record behind that module.

Imagine John manually requests Sarah's salary endpoint. Hiding the Payroll link is irrelevant to that direct request. The backend must check:

```text
Is the requester authenticated?
    → May their role perform this action?
    → May they access this particular employee/record?
    → Only then read or modify the data
```

A future API such as reading employee details needs ownership or scope rules. John may access his own record; HR may have wider access; a manager may have a team scope. Do not trust an employee ID merely because it is a valid UUID.

Default permission flags are false. Missing permission should mean deny, not unrestricted access. Some decisions need more than roles: requester identity, reporting relationship, company boundary, or record ownership. [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)

**Checkpoint R8:** Does `canRead: true` for Personal Details automatically authorize John to view every other employee's personal information? What additional question is missing?

### R9 Define disable delete and role-change behavior

**Open:** [roles.model.ts](../hrms-backend/src/model/roles.model.ts) and [auth.ts](../hrms-backend/src/middlewares/auth.ts).

Your chosen role policy is “inactive means not assignable to a new employee.” The employee account's `isActive` has a different meaning: it blocks login/protected use when false. Soft-deleting a role is another operation; normal paranoid role queries exclude it.

Do not assume a default technical behavior answers these business questions:

- Can existing employees keep an inactive role? You chose yes.
- Can someone assign a soft-deleted role? Usually no; implement the rule.
- What happens if a role with assigned employees is deleted? Define restrict, reassignment, or another explicit policy.
- What happens to existing tokens when someone's role changes?

The current middleware uses `decoded.roleId`, but does not compare it with the employee's current database role. An older valid token can retain an old role ID until another mechanism invalidates it. Permission edits for the same role are queried fresh by readPermission, but role membership changes are a separate issue. Options include loading current membership or invalidating sessions on role changes.

**Checkpoint R9:** An admin demotes John but leaves his `sessionId` unchanged. What role ID will the current middleware pass to the controller when John presents his old token?

### R10 Seed the complete menu safely

**Open:** [40-entry menu alignment seed](../hrms-backend/src/seeders/20261124200011-align-original-sidebar-routes.cjs) and [SUPER ADMIN permission alignment seed](../hrms-backend/src/seeders/20261124201353-align-super-admin-permissions.cjs).

The menu seed defines 40 entries using original backend UUIDs. Groups have null paths. Descendants point to their immediate parents, including Inventory, Reports, and Assessment children. It updates existing records by ID and inserts missing ones. It preserves existing activation values while assigning true to newly inserted routes.

The permission alignment seed targets the 35 additional routes for SUPER ADMIN. It uses a Set of existing role-route pairs to skip duplicates and gives its inserts fixed permission IDs for targeted rollback. It does not overwrite existing false flags just because the role is named SUPER ADMIN. A role name is not an automatic bypass in these queries.

Both alignment seeds use a transaction around their multi-operation `up` work. A transaction is a group of database changes that commit together or roll back together when the managed callback fails. Individual statements being atomic does not make a whole multi-statement script atomic.

Repeatability and concurrency are different. Selecting missing rows and then inserting them can still race with a second process. The unique role-route constraint remains the final protection; a concurrent insert may fail and require an intentional conflict policy.

For rollback, remove referencing permission records before route records. The menu rollback restores the five-route starting configuration; it is not a general snapshot of every possible future database state. A restrictive foreign key can block deleting a route that still has external references. `Op.in` filters membership in a list; list order is not deletion order. Explicit awaited deletion calls give an order, and a single statement can sometimes remove a parent and all its dependents without leaving invalid references.

**Checkpoint R10:** Why is it safer for the permission seed's `down()` to target its fixed permission IDs instead of deleting every permission belonging to SUPER ADMIN?

### RBAC interview recap

> Each employee has one role, and roles connect to navigation modules through permission records containing CRUD flags. The database enforces valid references and unique role-route pairs. A verified role context filters readable active modules, and a recursive function turns them into a menu tree. That menu is presentation data; business endpoints still need action-level and record-level authorization.

## Part 3 Pages and navigation

### P1 Connect the frontend without rebuilding permissions

**Open:** [Login.tsx](../hrms-frontend/src/pages/Accounts/Login.tsx), [authSlice.ts](../hrms-frontend/src/Store/Slice/authSlice.ts), and [permissionM.ts](../hrms-frontend/src/Model/permission/permissionM.ts).

```text
Login succeeds
    → dispatch adminLogin
    → request readPermission with token from Redux
    → dispatch updatePermission with returned tree
    → find first permitted path
    → navigate to that path
```

The original updatePermission converted names into URLs/icons and repeated child mapping at several depths. Your backend now returns sorted trees and paths, so Redux stores them directly. Icons remain a frontend presentation choice.

The response contracts are currently inconsistent: login uses nested `status`, while permission success uses top-level `message`, `code`, and `type`. Your frontend corrected the permission success condition to inspect the data array. The service still types both through a generic model expecting `status`; `any` hides that disagreement. A later contract cleanup should align runtime bodies, validation, and types.

**Checkpoint P1:** Why did checking `response.data.status` prevent permission dispatch when the backend returned a perfectly valid permission array?

### P2 Understand Redux persistence without trusting it

**Open:** [store.ts](../hrms-frontend/src/Store/store.ts) and [localStorage.ts](../hrms-frontend/src/Utils/localStorage.ts).

Redux is live shared state in this tab. The subscription serializes/encrypts the state and writes `Hrms-state`. Startup reads/decrypts/parses that saved state into `preloadedState`. Saving encrypts; loading decrypts. A refresh reconstructs memory from persistent data.

Browser persistence is not authentication. A token can survive storage for two days and still be expired, revoked, or replaced by another session. The backend is authoritative. A complete startup flow checks the session before presenting private data as current.

`VITE_CIPHER` is included in browser code, so AES encryption here does not create a secret boundary against JavaScript running in the application. Do not describe it as making localStorage tokens secure against XSS. [Vite environment variables](https://vite.dev/guide/env-and-mode) and [OWASP browser storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html)

HttpOnly cookie sessions were discussed as an alternative, but are not the current implementation. They prevent JavaScript from reading the cookie and require appropriate CSRF, SameSite, Secure, expiry, and deployment/CORS decisions. Do not mix that proposed design into an explanation of this project's token flow.

`as any` on the reducer weakens store inference. A typed selector documents the state it reads and subscribes to changes. A plain `store.getState()` call reads a snapshot; it does not subscribe a React component.

**Checkpoint P2:** You edit Redux in browser DevTools to set role = SUPER ADMIN. Should the backend grant admin access? Explain the trust boundary.

### P3 Trace nested routing and Outlet

**Open:** [AppRouting.tsx](../hrms-frontend/src/Routes/AppRouting.tsx), [ProtectedRoute.tsx](../hrms-frontend/src/Routes/ProtectedRoute.tsx), and [MainLayout.tsx](../hrms-frontend/src/Layout/MainLayout/MainLayout.tsx).

```text
URL matches a protected page
    → ProtectedRoute renders
        No token: Navigate to login
        Token present: Outlet renders MainLayout
            MainLayout renders Header and Sidebar
            Its Outlet renders the matched page
```

Outlet is a rendering slot. It does not change the URL, restart routing, or execute every child in the array. Navigate changes location. `navigate(path, { replace: true })` replaces a history entry; the current login source uses `navigate(destination)` without replace.

The guard checks token presence only. It does not verify signature, expiry, session revocation, or the current page's permission. A caller can bypass visual navigation; a business API must independently authorize requests.

The lazy import maps the module's default export to React Router's `Component`. Lazy loading defers route code loading; it is not an authorization boundary. A production host also needs SPA deep-link handling so a browser refresh on a frontend path serves the application rather than an unrelated server 404. [React Router nested routing](https://reactrouter.com/start/declarative/routing)

**Checkpoint P3:** Why can someone with a fake nonempty token get past this frontend guard but still fail the protected backend request?

### P4 Resolve paths and register real pages

**Open:** [routing.ts](../hrms-frontend/src/Routes/routing.ts), [AppRouting.tsx](../hrms-frontend/src/Routes/AppRouting.tsx), and [commanFunctions.tsx](../hrms-frontend/src/Utils/commanFunctions.tsx).

The backend menu holds navigation destinations. Frontend route registration still owns actual components. Your routing constants define more destinations than the router currently registers. Forty menu entries do not mean forty functioning pages.

The original project's `/admin` URL prefix is a routing namespace, not proof of an ADMIN role. Employee pages also use that prefix. Authorization must not infer identity from URL wording.

`getFirstPermittedPath()` returns the first non-null path in depth-first order, respecting backend sibling order. It does not currently validate that the path is internal or registered. Future hardening should handle invalid paths, incomplete pages, and no-access states deliberately. A wildcard route alone is not a substitute for a correct allowed destination.

Two personal-detail flows exist:

| Purpose | Path |
|---|---|
| My own profile | `/admin/employee/personal-details` |
| A selected employee | `/admin/employee/all-employees/:id` |

The first can use verified current-user context in its backend API. The second needs a concrete ID at navigation time and record-access checks. The `SingleEmployee` constant exists, but its route is not registered in the current router. Never store a literal `:id` as a usable sidebar destination and expect React Router to supply the value automatically.

**Checkpoint P4:** If the database returns `/admin/projects/tasks`, does that create a Tasks page? Name the other frontend work required.

### P5 Render and remember the sidebar

**Open:** [Sidebar.tsx](../hrms-frontend/src/Layout/Sidebar/Sidebar.tsx), [SidebarItem.tsx](../hrms-frontend/src/Layout/Sidebar/SidebarItem.tsx), and the active-route helper in [commanFunctions.tsx](../hrms-frontend/src/Utils/commanFunctions.tsx).

Sidebar reads the permission tree. SidebarItem renders one node and recursively renders its children. A path produces a NavLink; a null path produces an expandable group. `depth` selects existing CSS classes; it does not grant access or determine which records are returned.

NavLink handles link activity; the helper walks descendants to highlight a parent containing the active page. `end` makes the link's active match exact. Supporting detail pages as active descendants may later need explicit matching rules rather than raw string-prefix guessing.

Each group's `useState` is component-local and resets when the component is recreated. To remember manual choices, the component reads `hrms-sidebar-open-<routeId>` in a lazy state initializer and writes `true` or `false` when toggled. LocalStorage stores strings: `Boolean("false")` would be true, which is why the code compares the stored string explicitly.

A storage failure still permits in-memory toggling. The current key is browser/profile-wide, not per employee, and does not synchronize already-open component state between tabs. Those are product decisions for later.

The button's `aria-expanded` communicates state to assistive technology. Preserving CSS class names also requires preserving the elements/states selectors expect. Keeping a label named “active” in code does not automatically preserve keyboard behavior or styling.

**Checkpoint P5:** Why is saving exact manual choices different from automatically opening the current page's ancestors? Which behavior did we choose?

### P6 Keep failure handling connected

**Open:** response rejection handling in [httpService.ts](../hrms-frontend/src/Services/httpService.ts).

Several error branches currently show a toast and return normally. Returning normally from a rejected-promise handler can turn the chain into a fulfilled promise with `undefined`. This can bypass a mutation's expected onError behavior. The request interceptor's error handler is also not the place where ordinary server response-status failures arrive.

A coherent login flow needs to distinguish wrong credentials, permission-fetch failure, expired session, empty permissions, and an unimplemented destination. Do not show a full-success experience just because step one succeeded. Clear previous-user permissions when beginning a new authenticated identity, and prevent duplicate submissions while both requests are in flight.

**Checkpoint P6:** Why can the UI show an error toast while the request promise behaves like success? Which return value controls that outcome?

### Pages interview recap

> After login I fetch the role-filtered navigation tree and store it unchanged. The backend supplies paths while React Router registers the page components. A route guard wraps the shared layout, and nested Outlets render the matched page. The sidebar recursively renders the same tree. Browser state controls presentation, while protected backend APIs remain responsible for session validity and authorization.

## Practice lab

For every exercise, write **prediction → observation → explanation**. These are learning tasks, not claims that the cases have already passed. Keep the setup and test data separate from any real employee database.

### Lab A Trace one request with your finger

Open these in order: frontend login → account service → HTTP interceptor → backend server → auth router → login controller → model → response helper.

Write one sentence per file: “This file receives ___ and produces ___.” Record the actual endpoint and the exact JSON body shape. Then close the files and repeat the trace aloud.

Pass condition: you can distinguish the HTTP request, SQL lookup, JWT payload, and Redux action without calling all four “the data.”

### Lab B Inspect safe database fields

Run these SELECT queries in your development database. They do not return password hashes or tokens.

```sql
SELECT id, email, "roleId", "isActive"
FROM employees
WHERE email = 'john.doe@example.com';

SELECT id, name, "isActive", "deletedAt"
FROM roles;

SELECT name, path, "parentRouteId", priority
FROM routes
ORDER BY "parentRouteId" NULLS FIRST, priority;

SELECT "roleId", "routeId", "canRead", "canCreate"
FROM permissions
WHERE "roleId" = '6e5f9a85-db29-4960-bba9-74a334fb3731';
```

Pass condition: identify the role linking John to his permissions and explain why sorting these flat SQL results is not yet building a tree. PostgreSQL double quotes preserve the case of camelCase column names; single quotes delimit string values.

### Lab C Build a login test matrix

Use Postman variables for the local test credentials and tokens. Login modifies the current session, so capture a fresh token for each intended scenario.

| Case | Predict from current code | Production expectation |
|---|---|---|
| Correct active employee and password | 200 and token | Successful authenticated session |
| Wrong password | 401 | Generic credential failure |
| Unknown email | 404 | Consistent external credential failure |
| Empty field | 400 | Controlled validation response |
| Email is a number | Lowercase call can throw; 500 response | Reject invalid input with a client error |
| Inactive employee | Employee lookup returns null | Login denied |
| Employee has no role | Role lookup cannot establish a role; outcome may depend on malformed/null input handling | Deliberate denial with stable error contract |
| Backend/database unavailable | Request fails | Clear failure and retry behavior, no false success |

Capture actual HTTP status, response body shape, and whether a token was issued. Do not treat a toast as the entire test result.

Pass condition: explain the earliest decision point for each failure and why a validation failure should not look like a server outage.

### Lab D Test token and session boundaries

1. Request permissions without a token: expect 401.
2. Request with invalid token text: expect rejection.
3. Login as John, save token A, then login again and save token B.
4. Request permissions with A and then B.
5. Predict: the first session should fail once replaced; the latest should work if all other checks pass.

Add an expiry case using a deliberately short lifetime in a separate test setup. Restore test configuration afterward. Changing source/config is a controlled experiment, not an instruction to weaken a running shared environment.

Pass condition: distinguish invalid signature, expired token, replaced session, and disabled employee. These can share an external 401 while having different internal causes.

### Lab E Prove permission filtering with a second role

Create a separate learner role and test employee in a disposable setup. Give the role a readable group and one readable child. Do not modify SUPER ADMIN's rows to simulate everyone else's policy.

Predict and test:

- Readable active child with readable parent: included in the tree.
- canRead false: excluded.
- Route inactive: excluded by the join.
- Parent unreadable but child readable: current root builder omits the orphaned child.
- No readable permissions: empty tree, not a server exception.

Pass condition: distinguish filtering by role, filtering by route activity, and tree reachability. Choose and write down the parent visibility policy before “fixing” it.

### Lab F Write a tiny tree by hand

Use this pure input; short IDs are teaching labels, not valid UUID seed values:

```js
const routes = [
    { id: "E", name: "Employee", parentRouteId: null, priority: 1, path: null },
    { id: "P", name: "Personal", parentRouteId: "E", priority: 2, path: "/profile" },
    { id: "A", name: "Attendance", parentRouteId: "E", priority: 1, path: null },
    { id: "M", name: "Monthly", parentRouteId: "A", priority: 1, path: "/monthly" },
];
```

Before running anything, draw the output and write the order of recursive calls. Then walk through `buildTree` and compare. Add a root, an orphan, and a self-parent record one at a time and predict behavior.

Pass condition: explain the base case and why parent IDs are enough for all nesting levels in our new design.

### Lab G Practice migration and seed reasoning

On paper, design a nullable `dateOfBirth` addition. State the model change, new migration up/down behavior, and how existing records are handled. Do not rewrite an already applied create-table migration as the solution.

Then inspect the assignment seed and describe `bulkUpdate(table, values, where)`. Explain why a list of inserted records is appropriate for bulkInsert but not the update-values argument.

Finally, inspect the two alignment seeds. Explain how their transaction, existing-ID lookup, Set, fixed IDs, and targeted rollback solve different problems. Design a failure in the middle and predict whether earlier statements remain committed.

Pass condition: you can reason about schema, data, rollback, duplicate prevention, and foreign-key order separately.

### Lab H Test pages and persistence

Test the actual registered dashboard URL, not a path copied from memory. Check login → permissions → redirect, reload with restored auth state, an empty permission list, and an expired token that remains in localStorage.

Open and close Employee, refreshing after each choice. Explain why sidebar preferences survive while ordinary React state does not. Then sign in as a different test employee in the same browser and notice that current sidebar keys are not employee-scoped.

Pass condition: no claim that saved state proves current authentication, and no claim that a menu item creates its page.

### Lab I Design a future employee details API

Do not begin with an ORM call. Write these requirements first:

- Who can read their own record?
- Who can read another employee's record?
- Which fields can each actor see?
- How do we validate an ID and enforce ownership/scope?
- What is returned for a missing record versus an unauthorized record?
- Is the endpoint paginated if it returns a list?

Draw authentication → action permission → record scope → query → safe response. Then sketch the controller. This is where your menu work becomes real backend authorization.

Pass condition: the design rejects a changed URL ID unless access is actually permitted.

## Production review of this project

These are engineering follow-ups to the current implementation, not extra features already delivered. Prioritize correctness and access control before cosmetic refactors.

| Priority | Current code observation | Production reasoning and next action |
|---|---|---|
| 1 | Token guard checks only presence | Establish a startup/session check and consistent 401 handling; keep backend verification authoritative |
| 1 | Menu permissions are returned, but business APIs are not protected by that alone | Add deny-by-default action and record-scope authorization to each business endpoint |
| 1 | Middleware trusts the JWT roleId after checking employee/session | Define role-change invalidation or read current membership; test demotion with an old token |
| 1 | Async DB work is inside an unreturned jwt.verify callback promise | Use one deliberate error flow so DB failures become controlled responses |
| 1 | Token secret falls back to an empty string; lifetime is converted without validation | Validate required secrets and positive lifetime at startup; a signing failure should not be the first configuration check |
| 1 | Login only checks truthiness of fields | Validate body shape, types, lengths, and normalization before string operations/database work |
| 1 | Whole employee object and Redux state are logged | Remove credentials, hashes, tokens, and unnecessary personal data from logs |
| 1 | Tokens are persisted with a browser-shipped encryption key | Revisit session storage under the application's threat model; encryption here does not remove XSS token exposure |
| 2 | Password comparison is synchronous | Use async hashing/comparison in request handling and measure cost under load |
| 2 | Unknown user and wrong password return distinguishable failures | Use a consistent external authentication failure; consider timing differences and abuse controls |
| 2 | No login throttling in shown server/router | Add rate/abuse controls with an explicit operational policy |
| 2 | No logout/renewal endpoint in auth router | Define session expiry, invalidation, refresh if needed, and multi-device requirements before adding token retries |
| 2 | SessionId is stored before signing succeeds | Avoid replacing a valid session without a successful issuance outcome; test failures and concurrent logins |
| 2 | Response interceptor returns normally for several failures | Preserve rejection unless recovery is intentional; test mutation onError paths |
| 2 | Login and permission envelopes differ; `any` masks the mismatch | Define and validate one contract or explicit endpoint-specific contracts |
| 2 | Login starts permission loading after auth state is already set | Clear stale prior-user permissions, represent loading/error states, and disable duplicate submissions |
| 2 | No unified JSON error middleware is registered | Standardize errors without exposing database details or raw error strings |
| 2 | Database readiness check occurs after listening starts | Define readiness, fail startup appropriately, and close connections on shutdown |
| 3 | add-role-id migration has an empty down() in the current file | Repair and test the rollback strategy deliberately; blindly undoing it would not remove the column |
| 3 | Navigation paths are accepted as usable destinations | Validate internal paths, check frontend availability, handle unsupported paths and no-access results |
| 3 | Only three private pages are registered | Add planned pages/placeholders and route-specific UI guards without claiming menu seeding implements them |
| 3 | Store uses `as any`; login model says numeric ID while backend uses UUIDs | Align types, use runtime validation at boundaries, and gradually type ORM models |
| 3 | Initial test seed has demo credentials and broad admin permissions | Keep fixtures limited to development/test provisioning; design controlled production admin bootstrap |
| 3 | Sidebar state is browser-wide | Decide user scoping and cleanup; cross-tab preference updates are not currently implemented |

No need to fix all of these in one giant commit. Make one behavior concrete, test it, then move to the next risk.

### Logging and error handling

A logger service centralizes useful events, levels, and request context. Start with event names such as login rejected, session invalid, permission denied, and database unavailable. Prefer a request ID over dumping the request body.

Operational failure and expected denial need different internal classification. Externally, avoid leaking account existence or database implementation details. Internally, preserve enough structured information to diagnose the reason without exposing sensitive data.

In Express, an error middleware has `(err, req, res, next)`. Keep it after normal routes. Avoid double responses; a response-writing branch should stop its current handler path. A production error contract can be stable even when log details differ.

### Deployment and schema evolution

Think through a release as a sequence: validate configuration → apply compatible migrations → deploy compatible application code → check readiness → verify critical requests. Destructive schema changes and backfills may need an expand/backfill/contract plan rather than one abrupt deploy.

Transactions are not backups. A successful destructive rollback can remove data. Restore strategy, migration rollback, and redeploying an old application version are different operations.

Sequelize manages database connections through a pool. More application replicas multiply pool usage; measure capacity instead of opening one unbounded connection per request. Shared PostgreSQL state lets session invalidation work across backend instances, unlike a process-only blacklist. Permission caching can reduce queries, but cache invalidation must respect role/permission changes.

Your backend `dev` command uses tsx. Running TypeScript through a development runner is not proof of passing static type checks. Plan explicit type checking, an appropriate production run/build strategy, dependency locking, and repeatable migration tooling.

## Interview questions and model answers

Practise a short answer first. When asked a follow-up, use an example from the linked code rather than repeating the definition.

### Login and HTTP questions

1. **Explain login in 30 seconds.** The client submits credentials; the backend validates input, finds an active employee, checks the bcrypt hash, retrieves the role, stores a session ID, and signs a token. Later protected requests verify that token and current session.

2. **Why use POST for login?** Credentials belong in a request body rather than a URL. POST alone supplies no encryption; production uses HTTPS.

3. **What are req and res?** Express objects representing the incoming request and outgoing response. Middleware can attach request-scoped context for later handlers.

4. **What does express.json do?** Parses supported JSON request bodies. It does not validate that the JSON matches the business schema.

5. **What does CORS protect?** Browser cross-origin interaction rules. It is not authentication or a general firewall for an API.

6. **Why validate on the backend if the frontend already validates?** Every client can call the API directly, and browser checks can be bypassed or stale.

7. **401 versus 403?** 401 means valid authentication is absent or unacceptable. 403 means the request is forbidden, commonly after identity is established. Choose a consistent application contract and avoid leaking sensitive resource existence.

8. **Why can a database connection succeed while login fails?** The table, employee, hash, role, configuration, or endpoint logic may still be wrong. Connectivity is only one dependency check.

9. **What does await do?** Pauses that async function until a promise settles. Other work can continue while asynchronous I/O is pending; synchronous CPU work still blocks the event loop.

10. **Why use async bcrypt in a server?** Password work is deliberately expensive; synchronous calls block other JavaScript work while they run.

11. **Hashing versus encryption versus encoding?** Password hashing supports one-way verification; encryption can be reversed with a key; encoding changes representation. A readable JWT payload is not encrypted just because it is encoded.

12. **Why not compare freshly generated password hashes?** Random salts make those hash strings differ. Use the password library's verification function with the stored hash.

13. **Does a JWT eliminate database lookups?** It can support some stateless designs, but this project explicitly queries employees for current session/account validity.

14. **Decode versus verify?** Decode reads claims. Verification checks cryptographic integrity and applicable validity conditions. Decoded client claims are never a substitute for server verification.

15. **What happens if John logs in twice?** The stored session ID is replaced. Requests using the earlier token fail the session comparison if the current middleware is applied.

16. **What is missing for logout?** A defined client cleanup and server invalidation policy, implemented and tested through an endpoint or equivalent mechanism. Removing browser state alone does not invalidate a copied token.

### Database and TypeScript questions

17. **Model versus migration?** Model describes application mapping/behavior. Migration applies a versioned schema change. They must agree, but one is not automatically fed into the other.

18. **What is a seeder for?** Initial, reference, or test data. The first admin is a bootstrap problem; it need not be created through an already-authenticated employee API.

19. **Why use migrations instead of sync for this project?** Explicit, reviewable changes and consistent setup across environments. sync exists but is not our chosen schema-history mechanism.

20. **How does the CLI choose migrations?** It compares filenames to SequelizeMeta and runs pending files in order. It does not discover intent by inspecting which table currently exists.

21. **Why not edit an old migration for a new field?** Existing databases have already recorded it. A new migration moves those databases to the next schema state.

22. **What is a foreign key?** A database rule requiring a supplied reference to match an existing key. Nullability and row-activity policy are separate rules.

23. **Why a unique role-route pair?** One row holds the four flags for that combination. Duplicate rows create ambiguous/conflicting permission data.

24. **Why add database constraints as well as validation?** They protect integrity against concurrent requests, other clients, and bugs outside one validation path.

25. **How do you generate a UUID?** Use a standard library or database generator. Keep generated seed IDs fixed when other fixtures reference them; do not invent hexadecimal strings manually.

26. **What is a transaction?** A group of changes committed together or rolled back together on failure. It does not automatically serialize all competing business operations or make prechecks race-free.

27. **Can a seeder succeed without updating a row?** Yes. No matching WHERE row can mean no changes without an exception. Verify the intended record and assert counts when practical.

28. **Why did adding an interface not fix the Sequelize error?** A standalone interface does not change the model query's inferred type. Connect model typing to its attributes or use a consciously limited bridge; an assertion is not runtime validation.

29. **What does as any do?** Disables useful type checking for that expression. It does not transform or validate data, and it can damage downstream inference.

30. **Why do we hash in the seed if the model already hashes?** Raw bulk insertion bypasses the model setter. Hash exactly once along the actual write path.

### RBAC and security questions

31. **Authentication versus authorization?** Identity versus permission to perform an action on a resource. Both can be necessary for one request.

32. **Why is role-to-route many-to-many?** Each role accesses several modules, and each module can be used by several roles. Permissions is the junction with CRUD flags.

33. **Where does roleId on req come from?** The middleware verifies a token, obtains role context, and attaches it to the request for the controller. It should not be an arbitrary caller-selected role.

34. **Does hiding a sidebar item secure its API?** No. Enforce permission and resource-scope checks server-side on each protected business operation.

35. **What is IDOR or broken object-level authorization?** Accessing another record by changing its identifier when the server fails to check ownership/scope. UUID unpredictability does not replace authorization.

36. **What happens after a role change?** Decide how old sessions lose old privileges. The current middleware does not compare token membership to current membership, so session invalidation/current-role lookup needs an explicit policy.

37. **Should an inactive role always block login?** That is a business rule. Here it means not assignable, while employee account inactivity blocks access. Explain the chosen policy instead of assuming the name defines it.

38. **Why return generic login failures?** To avoid exposing whether an account exists or is disabled. Keep useful distinctions in safe internal logs and tests.

39. **Why is encrypted localStorage not a secret store here?** The decryption key is shipped to the browser. JavaScript running in that origin can use the same code/key and access credentials or tokens.

40. **What is least privilege?** Give only the actions and resource scope needed. A SUPER ADMIN seed is an explicit bootstrap grant, not an excuse to skip authorization design.

### Navigation and architecture questions

41. **Why does the backend return paths?** This project's navigation contract includes destinations so the frontend need not map names to URLs. Registered pages still live in the frontend; releases must keep both sides compatible.

42. **What does Outlet do?** Renders the next matched nested route at that location. It does not redirect or loop through every child definition.

43. **Why recursive menu rendering?** Every node has the same structure and may have children. One component/function can process each level using a stopping condition.

44. **What if the first permission entry is a group?** Search descendants for a usable page path, handle no destination, and validate that the destination is supported.

45. **Is Redux the source of truth for permissions?** No. It is a client-side view/cache for presentation. Server-side policy remains authoritative.

46. **Is a frontend account-service an API gateway?** No. It is an HTTP wrapper in the client. A gateway is a server-side entry point that can route or mediate service requests.

47. **Do controllers and model folders make microservices?** No. This is one backend application. Deployment and service boundaries are different from directory boundaries.

48. **How would you scale this first?** Measure request latency and database load, use async CPU-sensitive APIs, appropriate indexes/pagination/pooling, and fix correctness first. Add infrastructure when requirements justify it.

49. **What is the next step toward production?** Complete authorization and session/error behavior, validate contracts/configuration, and add repeatable automated checks. More sidebar pages alone do not close those gaps.

50. **How do you discuss unfinished work honestly?** State what the current code does, what has been demonstrated, and what you would improve with reasons. Do not label a manual successful login as a complete production authentication system.

## System design DSA OOP and Agile

### System design starts with boundaries and tradeoffs

You are already practising system design when you decide who owns a rule and what happens when a dependency fails. It is not reserved for drawing a million-user architecture.

| Question | Your project example | What an interviewer wants |
|---|---|---|
| What is authoritative? | PostgreSQL/current backend policy, not editable Redux | Clear trust boundaries |
| Where is state kept? | Employee sessionId, browser auth copy, sidebar preferences | Understand lifetime and consistency |
| What are the contracts? | Login body, JWT claims, permission envelope, route paths | Explicit shapes and failure behavior |
| What can fail? | DB lookup, signing config, stale token, missing page | Controlled degradation and diagnosis |
| What must be atomic? | Multi-row seed changes; future business updates | Awareness of partial completion |
| What becomes stale? | JWT role claims and persisted permission trees | An invalidation/refresh policy |
| How is it operated? | Readiness, safe logs, migrations, test fixtures | More than a happy-path demo |

For production architecture questions, first clarify expected users, concurrent usage, sensitive data, deployment topology, and access-change requirements. Do not propose Redis, queues, microservices, or a gateway before stating what problem they solve. This code's shared database session check is a design choice with a lookup cost and revocation benefit.

### DSA connections you can actually explain

DSA means data structures and algorithms. Link it to work already present:

| Concept | Example | Reasoning |
|---|---|---|
| Array | Permission query results | Convenient ordered collection; a full scan is O(n) |
| Set | Existing IDs in an alignment seed | Typical average constant-time membership rather than repeated scans |
| Map or lookup object | Group children by parent ID | Avoid scanning the complete route list for every node |
| Tree | Menu hierarchy | Parent-child traversal; maximum call-stack depth follows tree height |
| Recursion | buildTree and SidebarItem | Same operation repeated on smaller descendant sets |
| Sorting | Sibling priorities | Common comparison sorting is O(k log k) for k siblings |
| B-tree index | Email and unique pair lookups in PostgreSQL | Ordered index search; actual performance depends on query/selectivity/I/O |

The current builder filters the full input for each visited node: roughly O(n²) scanning work, plus sibling sorting. That is acceptable for a small sidebar. A parent-to-children lookup gives O(n) grouping/traversal, plus sorting; at worst the sorting contribution is O(n log n). Optimizing that does not require changing the response contract.

Practice explaining a small trace before reciting Big-O. For four nodes, list which arrays are scanned. Then increase the node count and reason about how work grows. Network and password-hashing time still contribute to real latency; Big-O is not a stopwatch.

A database table's self-reference is technically a directed relationship. It behaves as a tree/forest only when data follows the required parent rules. Existence constraints alone do not prove that structure is a valid tree.

### OOP without turning everything into classes

OOP means object oriented programming. Your Sequelize instances are objects with record data and operations. But good design does not require a new class for every file.

| Principle | Small explanation | Connection |
|---|---|---|
| Encapsulation | Hide implementation details behind an interface | Password-setting behavior or a token utility |
| Abstraction | Give callers a clear operation | loginUser hides HTTP details from the component |
| Single responsibility | Keep one reason for a unit to change | Separate HTTP formatting from business policy as complexity grows |
| Composition | Assemble behavior from smaller pieces | Express middleware/router/controller pipeline |
| Inheritance | A class specializes a parent | Sequelize can extend Model; your current define syntax is another style |
| Polymorphism | Interchangeable implementations obey a contract | A future real email service and test fake |
| Dependency injection | Supply a dependency instead of hiding it inside a unit | Pass a repository/password verifier for isolated tests |

These are connections and possible future refactors, not claims that this project implements every SOLID principle. TypeScript interfaces disappear at runtime; they are not OOP enforcement or input validation by themselves.

### Agile and professional delivery

Agile practice is small useful delivery plus feedback. Scrum is one specific framework, not a synonym for Agile or a mandatory ceremony list for this solo project.

Example story:

> As an active employee, I want to sign in and reach a permitted page so I can use the HRMS features assigned to me.

Story acceptance criteria describe behavior: correct credentials succeed; incorrect credentials do not create a session; permitted navigation loads; no-access and failure states are understandable. A Definition of Done describes the quality bar: reviewed changes, relevant tests/checks, documented setup, and no known release-blocking access-control gaps. [Scrum Guide](https://scrumguides.org/scrum-guide.html)

Repeat this workflow:

```text
Clarify requirement
    → Write acceptance criteria
    → Sketch data and request flow
    → Implement one coherent piece
    → Verify success and failure cases
    → Review Git diff and commit
    → Record remaining work and one lesson learned
```

Useful communication habits: describe bugs with reproduction steps and expected/actual results; state assumptions; explain tradeoffs; distinguish a confirmed result from a prediction. Ask for business decisions when rules are ambiguous, not permission for every routine coding choice.

## Checkpoint answer key

Try the questions first. A good answer points to the relevant file and states the cause, not only the result.

### Login answers

- **L1:** No. A listening process can still be unable to serve database-backed requests. Here readiness is checked after listening starts.
- **L2:** Put credentials in the intended request body and use HTTPS. A JSON body alone is not encrypted transport.
- **L3:** Login establishes credentials for a session; it cannot require the token it is meant to issue. Permissions are private data and require an authenticated request.
- **L4:** The number passes a truthiness check, then lowercasing can throw. Reject its type/shape as a client validation error before querying.
- **L5:** No. Both email and isActive conditions must match. Current inactive-account behavior follows the same missing-user branch.
- **L6:** The setter hashes the already-hashed text. Login compares the original submitted password against a hash of different input, so verification fails.
- **L7:** roleId is only a reference. The role query or an appropriate associated join supplies the role's fields.
- **L8:** It can contain an older session ID after another login. Signature validity and current server session acceptance are separate checks.
- **L9:** Any nonzero code is truthy, including failure codes. Use actual HTTP behavior plus explicit, validated response semantics.
- **L10:** Otherwise a caller could select a privileged role. Derive authenticated context from verified/current server policy.
- **L11:** The rejected async callback promise is detached from the outer flow. Return/await the relevant work or forward/catch the error in the correct boundary.
- **L12:** Before issuance: input, employee/account, password, role. On later requests: signature/expiry, active employee, current session, role context. A successful identity check still does not decide every action or record scope.

### RBAC answers

- **R1:** employees.roleId goes on the many side. Many employee rows can reference one role row; a single employeeId on a role cannot represent all those assignments.
- **R2:** The applied migration is recorded in history. Add a new schema step and also update the employee model to read/write the column.
- **R3:** No. Null is allowed absence, not a wildcard valid ID. A non-null reference must exist; assignment activity is a separate backend rule.
- **R4:** An update can match zero rows. Verify safe identifying fields and roleId through SELECT or a deliberate affected-row assertion.
- **R5:** No. Sequelize needs registered relationship metadata for include, independently of database referential integrity.
- **R6:** Only readable active Attendance. Payroll fails canRead; Holidays fails the included route filter.
- **R7:** The child is omitted because the tree starts at included roots. Define whether parents must be visible, are explicit non-action containers, or children can be promoted. Do not silently grant unauthorized parent actions.
- **R8:** No. Ask whether John may access the specific target employee/record and which fields he may receive.
- **R9:** The old token's roleId. The session check alone does not compare current role membership.
- **R10:** It removes only records created under that seed's IDs. Existing skipped permissions, original grants, and other roles remain protected from broad deletion.

### Page answers

- **P1:** The permission envelope had no status property. The conditional never dispatched even though the data was present.
- **P2:** No. Browser state can be changed. The server verifies tokens and evaluates current authorization independently.
- **P3:** The guard only checks truthiness. A backend verifier rejects a fake or expired token and checks the employee/session.
- **P4:** No. Implement/register a component or placeholder at the path, handle loading/errors, and protect its data APIs. Constants alone are not registration.
- **P5:** URL-driven expansion reveals active ancestors; persistence restores manually chosen state. We chose persistent manual choices, even when a parent contains the current page.
- **P6:** Showing a toast is a side effect. Returning normally from an error handler fulfills that promise chain; rejection must be propagated when recovery has not happened.

## Small concepts glossary

Use this when a tiny syntax detail blocks the bigger idea. Read the example in its actual file afterward.

| Concept | Plain meaning and project example |
|---|---|
| Client | Caller of the backend, such as browser or Postman |
| Server | Process accepting requests; Express handles them here |
| Endpoint | Method plus path defining an operation |
| Port | Network endpoint number for a listening service |
| Origin | Scheme, hostname, and port together |
| JSON | Text format for exchanging data; not a TypeScript object at rest |
| Serialization | Turn a value into a transferable/storable representation, such as JSON.stringify |
| Parsing | Interpret stored text, such as JSON.parse |
| Schema | Database structure and its rules |
| Row and column | One record and one field in a relational table |
| CRUD | Create, read, update, delete |
| Primary key | Unique non-null row identity |
| Foreign key | A checked reference to another key, possibly in the same table |
| Composite unique | Uniqueness of a combination, such as roleId plus routeId |
| Index | Additional lookup structure with storage/write tradeoffs |
| UUID | Standard identifier format; does not confer access |
| null | Explicit absence; may be stored as SQL NULL |
| undefined | JavaScript absence/unset value; not interchangeable with every SQL NULL operation |
| Empty string | Present text value with length zero; not a null UUID |
| Default | Value used when the relevant layer supplies an omitted field |
| Soft delete | Mark a record deleted while retaining it; paranoid models normally filter it |
| Association | ORM description of relationships for operations like include |
| Alias | Relationship name, such as childRoutes; spelling/case matters |
| Projection | Selecting fields through attributes rather than returning everything |
| Join | Match related rows from tables using a condition |
| Instance | ORM record object, with methods as well as data |
| Claim | Field inside a token payload |
| Salt | Random input used by password hashing to avoid identical stored hashes for equal passwords |
| Work factor | Cost setting controlling password-hash effort |
| Expiration | Time after which a credential should not be accepted |
| Revocation | Making an otherwise valid credential/session unacceptable |
| Idempotency | Repeating an intended operation does not create additional unintended effects; define which effects count |
| Transaction | Changes committed/rolled back as a unit |
| Race condition | Outcome depends on overlapping operations and their ordering |
| req.body | Parsed input body; still untrusted until validated |
| req.params | Named values captured from a route pattern |
| req.query | Query-string values |
| req.roleId | Custom request context attached by verified middleware |
| next | Continue Express processing or forward an error |
| return res... | Write a response and stop this handler's current execution path |
| async | Function returns a promise |
| await | Wait inside that function for a promise's result or rejection |
| Callback | Function supplied for another operation to call |
| Promise rejection | Async failure that must be handled or propagated |
| Destructuring | Extract fields: const { email } = req.body |
| Property renaming | const { id: routeId } = route gives local variable routeId |
| Spread | Copy enumerable fields: { ...route, path: newPath }; later fields override earlier ones |
| Optional chaining | obj?.field avoids access through null/undefined; it does not validate the resulting value |
| Nullish fallback | value ?? fallback applies for null/undefined, unlike || which also treats false/0/empty text as absent |
| map | Transform each item into an output item |
| filter | Keep items satisfying a condition |
| forEach | Perform work per item; does not build a returned mapped array or await async callbacks |
| some | Return true if any item matches |
| find | Return the first matching array item, or undefined |
| sort | Reorder an array in place; copy/filter first if mutation is inappropriate |
| Op.in | SQL membership filter, not an operation-order instruction |
| Set | Collection of distinct values used for membership checks |
| Recursion | A function processes related subproblems by calling itself |
| Base case | Condition that ends recursive work, such as an empty child list |
| Type annotation | Declares an expected compile-time type |
| Type assertion | Tells TypeScript to accept your claim; does not alter/validate runtime data |
| any | Opt out of useful checking for that expression |
| Interface or type alias | Describes a compile-time shape; neither validates network JSON |
| Generic | Parameterizes a reusable type/API, such as PayloadAction<IPermissionRoute[]> |
| Reducer | Computes a state update from an action |
| Immer | Redux Toolkit mechanism supporting draft-style reducer assignments |
| Selector | Reads a chosen part of state; useSelector subscribes React to it |
| Middleware | Processing around a pipeline; specify Redux, HTTP client, or server context |
| Lazy import | Load module code later; not a security boundary |
| Outlet | Render the matched nested child at this location |
| Navigate | Change frontend location declaratively |
| NavLink | Link with route activity information for styling/accessibility |
| Local state | Component memory that is recreated on remount/reload |
| Lazy initializer | Function used to calculate initial state when mounting |
| Token presence | A value exists; not proof of validity |
| Cache | A reusable copy that may become stale |
| SQL injection | Untrusted input interpreted as SQL structure; bind values rather than concatenate them |
| XSS | Untrusted script executing in the application origin |
| CSRF | Unwanted authenticated action induced through automatically attached credentials; relevant to cookie-session design |
| Least privilege | Only necessary actions and resource scope are granted |
| RBAC | Role based access control; not a synonym for hiding menu entries |

### Sequelize call shapes worth recognising

```text
createTable(table, columnDefinitions)
addColumn(table, columnName, columnDefinition)
removeColumn(table, columnName)
bulkInsert(table, arrayOfRecords, options)
bulkUpdate(table, valuesObject, whereObject, options)
bulkDelete(table, whereObject, options)
findOne(queryOptions) → one instance or null
findAll(queryOptions) → array of instances
```

These signatures explain several of your debugging moments. Look them up when implementing; recognize their purpose before memorizing their order.

## Revision plan

Use this as a sequence, not a deadline. Repeat a session until you can explain it plainly.

| Session | Read and practise | Evidence you understand it |
|---|---|---|
| 1 | L1 to L3 and file trace | Explain startup, HTTP, and route mounting |
| 2 | L4 to L6 and login matrix | Predict validation/account/password failures |
| 3 | L7 to L9 and JWT sketch | Explain role lookup, claims, signing, response nesting |
| 4 | L10 to L12 and session test | Explain verification, req context, async failure boundaries |
| 5 | R1 to R4 and database inspection | Draw relationships; explain migration/seed/constraint roles |
| 6 | R5 to R7 and hand-built tree | Read the join query and trace recursion |
| 7 | R8 to R10 and second-role exercise | Separate navigation, action permission, and record scope |
| 8 | P1 to P6 and browser checks | Trace Redux, paths, nested layout, and refresh behavior |
| 9 | Production review and lab I | Design an endpoint from requirements through tests |
| 10 | Interview questions without files | Give concise answers, then defend tradeoffs with code examples |

Score each explanation from 0 to 3: 0 means guessing; 1 means remembering the result; 2 means explaining cause and failure; 3 means pointing to code and proposing a relevant test/tradeoff. Focus practice on 0 and 1 scores rather than rereading everything equally.

### Start our next conversation here

Open [server.ts](../hrms-backend/server.ts). Without changing it, explain these three lines in your own words:

```ts
app.use(express.json());
app.use(routes);
app.listen(PORT, ...);
```

Then answer: **If the server says it is running, what additional evidence would convince you that login can actually work?**

We can review that answer together, then move through the checkpoints one at a time. Bro, the objective is to become able to reason from a requirement to code and evidence. It is not to remember every line of somebody else's HRMS.



