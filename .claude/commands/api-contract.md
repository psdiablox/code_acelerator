Design and write an OpenAPI 3.1 contract for a new feature. Store it in shared/contracts/.

## Arguments
$ARGUMENTS — describe what needs to be built (e.g. "user auth: register, login, logout, get profile")

## This runs before any backend or frontend code is written.

## Steps

### 1. Ask clarifying questions if anything is unclear
Before writing a single line of YAML, resolve:
- What data entities are involved?
- What are the exact response shapes?
- Are there pagination, filtering, or sorting requirements?
- What authentication does each route require?
- What are the error cases for each endpoint?

### 2. Design the resource structure
Follow REST conventions:
```
GET    /api/resources          → list (paginated)
POST   /api/resources          → create
GET    /api/resources/:id      → get one
PUT    /api/resources/:id      → full replace
PATCH  /api/resources/:id      → partial update
DELETE /api/resources/:id      → delete
```
Nest sub-resources: `GET /api/users/:id/orders`

### 3. Write the OpenAPI 3.1 spec
File: `shared/contracts/api-spec.yaml`
```yaml
openapi: 3.1.0
info:
  title: Acelerator API
  version: 1.0.0

servers:
  - url: /api

paths:
  /items:
    get:
      summary: List items
      parameters:
        - name: limit
          in: query
          schema: { type: integer, default: 20, maximum: 100 }
        - name: offset
          in: query
          schema: { type: integer, default: 0 }
      responses:
        '200':
          content:
            application/json:
              schema:
                type: object
                required: [items, total]
                properties:
                  items:
                    type: array
                    items: { $ref: '#/components/schemas/Item' }
                  total: { type: integer }
    post:
      summary: Create item
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/CreateItemInput' }
      responses:
        '201':
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Item' }
        '400':
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Error' }

components:
  schemas:
    Item:
      type: object
      required: [id, name, createdAt]
      properties:
        id: { type: integer }
        name: { type: string, minLength: 1, maxLength: 200 }
        createdAt: { type: string, format: date-time }

    CreateItemInput:
      type: object
      required: [name]
      properties:
        name: { type: string, minLength: 1, maxLength: 200 }

    Error:
      type: object
      required: [error]
      properties:
        error: { type: string }
```

### 4. Contract rules
- Every field that can be null must say `nullable: true` or use `oneOf`
- Every error response uses `{ error: string }` — never leak stack traces
- Dates are always ISO 8601 strings (`format: date-time`)
- IDs are integers (DB auto-increment) or UUIDs — decide and be consistent
- Pagination uses `limit` + `offset` and returns `total`
- Authentication: add `security` requirement and `BearerAuth` scheme when needed

### 5. Log the decision
```
shared/decisions.log: [DATE] [backend-agent] Defined contract for <feature> — <endpoints list>
```

### 6. Notify frontend-agent
After writing the contract, announce:
"Contract ready at shared/contracts/api-spec.yaml. frontend-agent can now begin implementation."
