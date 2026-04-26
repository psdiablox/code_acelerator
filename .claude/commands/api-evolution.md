Safely evolve an API contract and update all consumers.

## Arguments
$ARGUMENTS — description of the change needed (e.g. "add user.avatarUrl to GET /users/:id response")

## Steps

1. **Understand the request** from $ARGUMENTS:
   - What new data is needed?
   - Which endpoint is affected?
   - What is the consumer (frontend component) that needs it?

2. **Read the current contract** at `shared/contracts/api-spec.yaml`

3. **Update the contract**:
   - Add new fields to the response schema (additive changes are safe)
   - If removing or renaming: flag as BREAKING and ask for confirmation before proceeding
   - Document the change with a version comment

4. **Update the backend**:
   - Locate the route handler for the affected endpoint
   - Add the new data to the response (query DB, compute, or fetch from external source)
   - Ensure the new field is always present (no undefined/null unless the schema allows it)

5. **Update the frontend**:
   - Locate the component(s) that call this endpoint
   - Use the new field
   - Update TypeScript types if applicable

6. **Run tests** to verify nothing broke:
   - Backend: unit tests for the route
   - Frontend: component tests
   - E2E: Playwright tests that touch this flow

7. **Log the decision** in `shared/decisions.log`:
   ```
   [DATE] [backend-agent] Added avatarUrl to GET /users/:id — required by ProfileHeader component
   ```

## Contract Rules
- backend-agent OWNS the contract
- frontend-agent CONSUMES the contract, never invents endpoints
- All changes go through this skill to maintain traceability
